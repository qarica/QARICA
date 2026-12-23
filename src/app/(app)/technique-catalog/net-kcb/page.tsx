import {NetLibrary} from "@/components/technique-net-library";
import {hasPermission,requireUserContext} from "@/lib/auth";
export default async function Page(){
 const {user}=await requireUserContext();
 return <NetLibrary manage={hasPermission(user,"technique_catalog.manage")}/>;
}